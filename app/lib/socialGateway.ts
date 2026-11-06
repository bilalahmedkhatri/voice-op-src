import {gatewayFetch,gatewayJson} from './gateway';
import {OwnershipError} from './auth/ownership';
export async function socialCapabilities() {
  // A capability is trusted only when reported by the authenticated gateway.
  // The old gateway accepts unknown fields but always publishes to Facebook.
  const response=await gatewayFetch('/api/v1/facebook/capabilities');
  if([403,404].includes(response.status))return {destinations:['facebook'],post_types:['post','photo','video'],manage_posts:false};
  const data=await gatewayJson(response);
  if(!Array.isArray(data.destinations)||!Array.isArray(data.post_types))throw new OwnershipError('Publishing capabilities are unavailable.',503);
  return {destinations:data.destinations as string[],post_types:data.post_types as string[],manage_posts:data.manage_posts===true};
}
export async function requireSocialCapability(destination:string,type:string) {
  const caps=await socialCapabilities();
  if(!caps.destinations.includes(destination)||!caps.post_types.includes(type)){
    throw new OwnershipError('This publishing option is not available from the connected service yet. Choose a supported Facebook post type.',501);
  }
}
