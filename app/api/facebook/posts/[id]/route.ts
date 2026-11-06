import {NextRequest,NextResponse} from 'next/server';
import {requireUser,ownershipErrorResponse} from '@/app/lib/auth/ownership';
import {manageSocialPost} from '@/app/lib/manageSocialPost';
export async function DELETE(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
  try{return NextResponse.json(await manageSocialPost(await requireUser(),(await params).id,request,true));}catch(error){return ownershipErrorResponse(error);}
}
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
  try{return NextResponse.json(await manageSocialPost(await requireUser(),(await params).id,request,false));}catch(error){return ownershipErrorResponse(error);}
}
