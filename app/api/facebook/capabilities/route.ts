import {NextResponse} from 'next/server';
import {requireUser,ownershipErrorResponse} from '@/app/lib/auth/ownership';
import {socialCapabilities} from '@/app/lib/socialGateway';
export async function GET(){
  try{await requireUser();return NextResponse.json(await socialCapabilities(),{headers:{'Cache-Control':'private, no-store'}});}
  catch(error){return ownershipErrorResponse(error);}
}
