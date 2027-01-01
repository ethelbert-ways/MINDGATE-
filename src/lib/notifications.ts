import webpush from "web-push";
import {createAdminClient} from "@/lib/supabase/admin";
type Input={userId:string;type:"review_update"|"assessment_ready"|"assessment_delayed"|"assessment_failed";title:string;body:string;href:string;dedupeKey?:string;metadata?:Record<string,unknown>};
export async function createUserNotification(input:Input){
 const admin=createAdminClient();
 const {data:row,error}=await admin.from("notifications").insert({user_id:input.userId,type:input.type,title:input.title.slice(0,120),body:input.body.slice(0,500),href:input.href,dedupe_key:input.dedupeKey??null,metadata:input.metadata??{}}).select("id").single();
 if(error){if(error.code==="23505"&&input.dedupeKey)return null;console.error("[mindgate-notifications] insert_failed",error.code);return null;}
 const pub=process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY||process.env.VAPID_PUBLIC_KEY,priv=process.env.VAPID_PRIVATE_KEY,subject=process.env.VAPID_SUBJECT;
 if(!pub||!priv||!subject)return row;
 try{
  webpush.setVapidDetails(subject,pub,priv);
  const {data:subs}=await admin.from("push_subscriptions").select("id,endpoint,p256dh,auth").eq("user_id",input.userId);
  const payload=JSON.stringify({title:input.title,body:input.body,url:input.href,notificationId:row.id});
  await Promise.all((subs||[]).map(async s=>{try{await webpush.sendNotification({endpoint:s.endpoint,keys:{p256dh:s.p256dh,auth:s.auth}},payload,{TTL:3600});}catch(e){const status=(e as {statusCode?:number}).statusCode;if(status===404||status===410)await admin.from("push_subscriptions").delete().eq("id",s.id);else console.error("[mindgate-notifications] push_failed",status||"unknown");}}));
 }catch{console.error("[mindgate-notifications] push_config_error");}
 return row;
}
