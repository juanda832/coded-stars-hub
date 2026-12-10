import 'server-only'
import {reviewSchema} from './review-schema'
import {withStore} from './store'
import type {User} from './types'

export {reviewSchema} from './review-schema'
export function withHubStore<T>(user:User,fn:()=>Promise<T>):Promise<T> {
 return withStore(fn,user.reviewer?reviewSchema(user.reviewer.id):undefined)
}
