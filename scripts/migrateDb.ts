import fs from 'node:fs/promises';
import path from 'node:path';
import postgres from 'postgres';
import dotenv from 'dotenv';
dotenv.config({path:'.env.local',quiet:true});
dotenv.config({path:'.env',quiet:true});

export async function migrateDatabase() {
  const connection=process.env.DATABASE_URL||process.env.POSTGRES_URL;
  if(!connection)throw new Error('Database URL is not configured.');
  const sql=postgres(connection,{max:1,prepare:false,connect_timeout:10});
  try{
    await sql.begin(async tx=>{
      await tx.unsafe("SELECT pg_advisory_xact_lock(7281028)");
      // The driver executes the complete SQL document; dollar-quoted functions
      // must never be split at semicolons.
      const present=await tx.unsafe("SELECT to_regclass('public.users') AS users");
      if(!present[0]?.users)await tx.unsafe(await fs.readFile(path.join(process.cwd(),'app/lib/db/schema.sql'),'utf8'));
      const required=await tx.unsafe("SELECT bool_and(to_regclass('public.'||name) IS NOT NULL) AS compatible FROM unnest(ARRAY['users','sessions','generation_history','user_quotas','voice_presets','json_templates','facebook_pages','scheduled_posts','credit_history']) AS name");
      if(required[0]?.compatible!==true)throw new Error('The configured database is not a compatible GenZee user database.');
      await tx.unsafe('CREATE TABLE IF NOT EXISTS app_schema_migrations(version text PRIMARY KEY,applied_at timestamptz NOT NULL DEFAULT now())');
      const folder=path.join(process.cwd(),'app/lib/db/migrations');
      for(const name of (await fs.readdir(folder)).filter(name=>/^\d+_[a-z0-9_]+\.sql$/.test(name)).sort()){
        const version=name.slice(0,-4);
        const existing=await tx.unsafe('SELECT 1 FROM app_schema_migrations WHERE version=$1',[version]);
        if(existing.length)continue;
        await tx.unsafe(await fs.readFile(path.join(folder,name),'utf8'));
        await tx.unsafe('INSERT INTO app_schema_migrations(version) VALUES($1) ON CONFLICT DO NOTHING',[version]);
      }
      const revision=await tx.unsafe("SELECT 1 FROM app_schema_migrations WHERE version='202610280001_p1_operations'");
      if(!revision.length)throw new Error('Required accounting migration is missing.');
    });
  }finally{await sql.end();}
}
