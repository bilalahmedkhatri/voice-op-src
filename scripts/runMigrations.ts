import {migrateDatabase} from './migrateDb';
migrateDatabase().then(()=>console.log('Database schema and migrations verified.')).catch(()=>{
  // Do not print connection strings, SQL bodies or driver messages.
  console.error('Database migration failed. No changes were committed.');
  process.exitCode=1;
});
