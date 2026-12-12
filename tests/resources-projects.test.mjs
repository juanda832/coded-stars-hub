import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeResource,publicResource,orderedResources } from '../lib/resources.ts'
import { curatedResources } from '../lib/resources-catalog.ts'
import { normalizeProject,projectSharedText,projectDate,projectView,canTransitionProject,allowedProjectStatuses } from '../lib/projects.ts'

const resource={title:'Resource fixture',englishTitle:'Second title',description:'An academic resource for testing.',organization:'Example',category:'programming',level:'beginner',type:'guide',language:'en',origin:'external',cost:'free',link:'https://example.org/resource',source:'https://example.org/source',confirmed:true,reviewNote:'Reviewed in QA.'}
test('resources require clear provenance and editorial confirmation before publishing',()=>{
 assert.throws(()=>normalizeResource({...resource,confirmed:false},true),{message:'reviewNeeded'})
 assert.throws(()=>normalizeResource({...resource,source:''},true),{message:'invalid'})
 assert.throws(()=>normalizeResource({...resource,origin:'coded'},true),{message:'invalidLink'})
 assert.equal(normalizeResource({...resource,origin:'coded',link:'https://www.codingeducation.us/',source:'https://codingeducation.us/'},true).fields.origin,'coded')
 assert.throws(()=>normalizeResource({...resource,origin:'coded',link:'https://evilcodingeducation.us/',source:'https://codingeducation.us/'},true),{message:'invalidLink'})
 assert.equal(normalizeResource({...resource,description:'',confirmed:false},false).fields.title,resource.title)
})
test('resource links reject unsafe schemes and restrict internal links to real Hub destinations',()=>{
 for(const input of ['javascript:alert(1)','https://127.0.0.1','https://user:pass@example.org','http://example.org','http://localhost'])assert.throws(()=>normalizeResource({...resource,link:input},false),{message:'invalidLink'})
 assert.throws(()=>normalizeResource({...resource,origin:'hub',link:'/api/accounts',source:'/api/accounts'},false),{message:'invalidLink'})
 assert.equal(normalizeResource({...resource,origin:'hub',link:'/#/preparacion',source:'/tutorials/overview.mp4'},true).fields.link,'/#/preparacion')
})
test('paid and potentially paid resources require clear costs',()=>{
 for(const cost of ['optional','paid'])assert.throws(()=>normalizeResource({...resource,cost},true),{message:'costNeeded'})
 assert.equal(normalizeResource({...resource,cost:'optional',costNote:'Hardware purchase may apply.'},true).fields.cost,'optional')
})
test('resource publication omits review identities and notes for non-administrators',()=>{
 const record={...normalizeResource(resource,true).fields,id:'fixture',status:'published',version:1,createdAt:'2026-01-01',updatedAt:'2026-01-01',editorNote:'Private note',review:{date:'2026-01-01',by:'private',note:'Private reviewer note'}}
 assert.equal(Object.hasOwn(publicResource(record),'review'),false)
 assert.equal(Object.hasOwn(publicResource(record),'editorNote'),false)
 assert.equal(publicResource({...record,status:'archived'}),undefined)
 assert.equal(publicResource({...record,status:'draft'}),undefined)
 assert.equal(publicResource({...record,review:undefined}),undefined)
 assert.equal(orderedResources([record,{...record,id:'featured',featured:true}])[0].id,'featured')
})
test('curated sources are authentic source links with explicit external/Hub labels, not institutional partnerships',()=>{
 const seen=new Set()
 assert.equal(new Set(curatedResources.map(item=>item.category)).size,13)
 assert.equal(curatedResources.length,14)
 for(const item of curatedResources){
  assert.ok(!seen.has(item.id));seen.add(item.id)
  const {review}=item
  assert.ok(review&&review.by==='editorial-source-check')
  assert.ok(['external','hub'].includes(item.origin))
  assert.equal(normalizeResource({...item,confirmed:true,reviewNote:review.note},true).fields.link,new URL(item.link,'https://coded-stars-beta.vercel.app').href.replace(/^https:\/\/coded-stars-beta\.vercel\.app/,''))
 }
})

const projectInput={title:'Team project',englishTitle:'English title',objective:'Learn a skill with classmates',description:'Work on an educational project with supervision.',category:'steam',skills:'Programming and design',ownerId:'staff-admin',startDate:'2026-12-11',dueDate:'2026-12-31',status:'active'}
const project={...normalizeProject(projectInput),id:'p',version:1,createdAt:'2026-12-12',updatedAt:'2026-12-12',
 members:[{memberId:'private-user-1',role:'Researcher',joinedAt:'2026-12-12'},{memberId:'private-user-2',role:'Designer',joinedAt:'2026-12-12'}],
 interests:[{memberId:'private-user-3',status:'pending',createdAt:'2026-12-12',updatedAt:'2026-12-12'}],
 milestones:[{id:'m',title:'Prototype',dueDate:'2026-12-20',status:'todo'}],tasks:[{id:'t',title:'Research',description:'Investigate',milestoneId:'m',memberId:'private-user-1',dueDate:'2026-12-20',status:'doing'}],
 resources:[{id:'r',title:'Reference',link:'https://example.org/'}],deliveries:[{id:'d',taskId:'t',memberId:'private-user-1',note:'Confidential delivery',link:'https://example.org/d',status:'submitted',updatedAt:'2026-12-12'}]}
test('published projects require a goal, calendar and safe thematic text',()=>{
 assert.throws(()=>normalizeProject({...projectInput,objective:''}),{message:'invalid'})
 assert.throws(()=>normalizeProject({...projectInput,dueDate:'2026-12-01'}),{message:'invalidDate'})
 assert.throws(()=>projectDate('2026-02-30'),{message:'invalidDate'})
 assert.throws(()=>projectSharedText('Contact test@example.org',140),{message:'privateText'})
 assert.throws(()=>projectSharedText('Contact +1 555 123 4567',140),{message:'privateText'})
 assert.throws(()=>projectSharedText('Visit https://example.org',140),{message:'privateText'})
 assert.equal(normalizeProject({...projectInput,status:'draft',description:'',objective:'',startDate:'',dueDate:''}).status,'draft')
})
test('project catalog does not reveal staff IDs, participants, requests or resources to non-members',()=>{
 const view=projectView(project,'private-user-3','star')
 assert.equal(view.myInterest,'pending')
 for(const key of ['ownerId','members','interests','resources','tasks','deliveries','workspace','managed'])assert.equal(Object.hasOwn(view,key),false,key)
 assert.equal(JSON.stringify(view).includes('private-user'),false)
 assert.equal(JSON.stringify(projectView(project,'host-x','host')).includes('private-user'),false)
 assert.equal(projectView({...project,status:'draft'},'private-user-1','star'),undefined)
 assert.equal(projectView({...project,status:'archived'},'private-user-1','star'),undefined)
 assert.deepEqual(projectView(project,'staff-admin','admin').managed,project)
})
test('authorized members receive numbered peers and only own submissions, no student IDs',()=>{
 const view=projectView(project,'private-user-1','star')
 assert.equal(view.joined,true)
 assert.equal(view.workspace.myRole,'Researcher')
 assert.equal(view.workspace.members[1].number,2)
 assert.equal(view.workspace.members[1].self,false)
 assert.equal(view.workspace.tasks[0].assignedToMe,true)
 assert.equal(view.workspace.myDeliveries.length,1)
 assert.equal(JSON.stringify(view).includes('private-user'),false)
 const other=projectView(project,'private-user-2','star')
 assert.equal(other.workspace.tasks[0].assignedToMe,false)
 assert.equal(other.workspace.myDeliveries.length,0)
 assert.equal(JSON.stringify(other).includes('Confidential delivery'),false)
})

test('project transitions never reopen completed, cancelled or archived projects',()=>{
 assert.deepEqual(allowedProjectStatuses(undefined),['draft','open'])
 assert.equal(canTransitionProject('draft','open'),true)
 assert.equal(canTransitionProject('open','active'),true)
 assert.equal(canTransitionProject('active','completed'),true)
 assert.equal(canTransitionProject('completed','archived'),true)
 for(const from of ['completed','cancelled','archived'])for(const to of ['draft','open','active'])assert.equal(canTransitionProject(from,to),false)
})
