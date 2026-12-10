import {createHash} from 'node:crypto'

export function reviewSchema(adminId:string,namespace=process.env.CODED_REVIEW_NAMESPACE){
 const scope=namespace?JSON.stringify([namespace,adminId]):adminId
 return 'coded_hub_review_'+createHash('sha256').update(scope).digest('hex').slice(0,16)
}
