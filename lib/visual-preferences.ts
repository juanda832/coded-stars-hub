import type {HomeInterest,HomeItem} from './home-context'
import type {ExperienceProgram} from './program-experiences'

const isProgram=(p:string):p is ExperienceProgram=>p==='London'||p==='Tokyo'||p==='Orlando'
const destinations={Orlando:'crew-three',London:'thames',Tokyo:'skytree'} as const
const interestPhotos={technology:'compute',steam:'robot-control',leadership:'workshop',entrepreneurship:'prototype',international:'alma',communication:'hackathon'} as const
const categories:Record<string,string>={
 ai:'compute',web:'rust',programming:'pi',computerScience:'memory',robotics:'robot-control',finance:'prototype',entrepreneurship:'prototype',
 leadership:'workshop',communication:'hackathon',international:'alma',science:'alma',engineering:'chassis',steam:'lab',
}

// Only data already visible to this Star. Never infer attendance from calendar entries.
export function visualChoice(programs:string[], active:string|undefined, interests:readonly HomeInterest[], items:readonly HomeItem[]){
 const profile=programs.find(isProgram)
 const current=active&&isProgram(active)?active:undefined
 const program=profile??current
 const activity=items.find(i=>i.relation==='joined'||i.relation==='confirmed')
 if (activity) return {program,scene:categories[activity.category]??(activity.kind==='project'?'chassis':'lab'),reason:'activity' as const}
 if (interests.length) return {program,scene:interestPhotos[interests[0]],reason:'interest' as const}
 if (program) return {program,scene:destinations[program],reason:profile?'profile' as const:'meeting' as const}
 return {program:undefined,scene:'alma' as const,reason:'discover' as const}
}

const resourceScenes = {
  programming:'pi',ai:'compute',robotics:'robot-control',math:'memory',engineering:'engineer',research:'alma',
  entrepreneurship:'prototype',finance:'chassis',leadership:'workshop',communication:'hackathon',competitions:'arena',
  testimonies:'rowing',tutorials:'lab',
} as const

export function resourceScene(id:string, category:keyof typeof resourceScenes) {
  return id==='curated-resource-mdn' ? 'rust' : resourceScenes[category]
}
