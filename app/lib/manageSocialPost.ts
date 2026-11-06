import {gatewayFetch,gatewayJson} from './gateway';
import {OwnershipError,type OwnerContext} from './auth/ownership';
import {socialCapabilities} from './socialGateway';
import {jsonObject,schedule,text} from './validation';
export async function manageSocialPost(context:OwnerContext,id:string,request:Request,remove:boolean) {
  text(id,'Post ID');
  const {user,sql}=context;
  const rows=await sql.query('SELECT id,page_id,fb_post_id,destination,status FROM scheduled_posts WHERE id=$1 AND user_id=$2 LIMIT 1',[id,user.id]);
  if(!rows.length)throw new OwnershipError('Post not found.',404);
  const post=rows[0];
  if(post.status!=='scheduled'||post.destination!=='facebook'||!post.fb_post_id)throw new OwnershipError('Only scheduled Facebook posts can be changed.',409);
  const body=remove?{}:await jsonObject(request);
  const timestamp=schedule(body.scheduled_publish_time);
  if(body.message!==undefined&&typeof body.message!=='string')throw new OwnershipError('Invalid message.',400);
  if(!remove&&timestamp===null&&body.message===undefined)throw new OwnershipError('No post changes provided.',400);
  const caps=await socialCapabilities();
  if(!caps.manage_posts)throw new OwnershipError('The connected publishing service does not support changing scheduled posts yet.',501);
  const response=await gatewayFetch('/api/v1/facebook/posts/'+encodeURIComponent(post.fb_post_id),{
    method:remove?'DELETE':'PATCH',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({page_id:post.page_id,...(!remove?{scheduled_publish_time:timestamp,message:body.message}:{})}),
  });
  const result=await gatewayJson(response);
  if(result.status!=='success')throw new OwnershipError('Remote post update was not confirmed.',502);
  // Never mark a local cancellation/reschedule successful before remote confirmation.
  const updated=remove?
    await sql.query("UPDATE scheduled_posts SET status='cancelled',updated_at=now() WHERE id=$1 AND user_id=$2 AND status='scheduled' RETURNING id",[id,user.id]):
    await sql.query("UPDATE scheduled_posts SET scheduled_publish_time=COALESCE($3::timestamptz,scheduled_publish_time),message=COALESCE($4::text,message),updated_at=now() WHERE id=$1 AND user_id=$2 AND status='scheduled' RETURNING id",[id,user.id,timestamp===null?null:new Date(timestamp*1000).toISOString(),body.message??null]);
  if(!updated.length)throw new OwnershipError('Remote update completed. Refresh the queue to confirm its state.',409);
  return {status:'success',id,message:remove?'Scheduled post cancelled.':'Scheduled post updated.'};
}
