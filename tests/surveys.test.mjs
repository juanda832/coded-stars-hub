import test from 'node:test'
import assert from 'node:assert/strict'
import { surveyDraft, surveyDate, surveyPhase, surveyVisible, surveyAnswers, countSurveyAnswers, emptySurveyAggregate, surveyResults, surveyCSV } from '../lib/surveys.ts'
const draft = {title:'Una prueba',description:'',topic:'workshop',audience:'star',privacy:'confidential',opensAt:'2026-10-01T12:30:00Z',closesAt:'2026-10-04T12:30:00Z',questions:[
 {kind:'choice',prompt:'¿Qué te interesa?',options:['A','B']},
 {kind:'multiple',prompt:'¿Qué opciones?',options:['A','B','C']},
 {kind:'scale',prompt:'Valoración'},
 {kind:'text',prompt:'Algo más?'},
]}
const survey={...surveyDraft(draft),id:'test',version:1,status:'published'}
test('draft validates required times, audience and distinct choices',()=>{
 assert.equal(surveyDate(draft.opensAt),'2026-10-01T12:30:00.000Z')
 assert.throws(()=>surveyDate('2026-02-30T00:00:00Z'),/invalid_survey/)
 assert.throws(()=>surveyDate('2026-10-01T12:30:00'),/invalid_survey/)
 assert.throws(()=>surveyDraft({...draft,closesAt:draft.opensAt}),/invalid_survey/)
 assert.throws(()=>surveyDraft({...draft,questions:[{kind:'choice',prompt:'abc',options:['A','a']}]}),/invalid_survey/)
 assert.throws(()=>surveyDraft({...draft,audience:'admin'}),/invalid_survey/)
})
test('survey respects publication, opening and precise close',()=>{
 assert.equal(surveyPhase(survey,'2026-10-01T12:29:00Z'),'upcoming')
 assert.equal(surveyPhase(survey,'2026-10-01T12:31:00Z'),'open')
 assert.equal(surveyPhase(survey,'2026-10-04T12:30:00.000Z'),'closed')
 assert.equal(surveyVisible(survey,'host'),false)
 assert.equal(surveyVisible(survey,'star'),true)
 assert.equal(surveyVisible({...survey,status:'draft'},'star'),false)
})
test('validates all question types and rejects unsafe text and duplicate choices',()=>{
 assert.deepEqual(surveyAnswers(survey,[0,[2,0],5,' Bien ']),[0,[0,2],5,'Bien'])
 assert.throws(()=>surveyAnswers(survey,[1,[0,0],3,'']),/invalid_answer/)
 assert.throws(()=>surveyAnswers(survey,[1,[0],0,'']),/invalid_answer/)
 assert.throws(()=>surveyAnswers(survey,[1,[0],5,'mail@example.com']),/invalid_comment/)
 assert.throws(()=>surveyAnswers(survey,[1,[0],5,'https://example.com']),/invalid_comment/)
})
test('results are withheld until cohort is closed and large enough; prototype strings safe',()=>{
 let agg=emptySurveyAggregate(survey)
 for(let i=0;i<4;i++)agg=countSurveyAnswers(survey,agg,[0,[0,2],5,'__proto__'])
 assert.deepEqual(surveyResults(survey,agg,'2026-10-05T00:00:00Z'),{total:4,withheld:true,questions:[]})
 agg=countSurveyAnswers(survey,agg,[1,[1],1,'__proto__'])
 assert.deepEqual(surveyResults(survey,agg,'2026-10-02T00:00:00Z'),{total:null,withheld:true,questions:[]})
 const closed=surveyResults(survey,agg,'2026-10-05T00:00:00Z')
 assert.equal(closed.withheld,false)
 assert.deepEqual(closed.questions[0].counts,[4,1])
 assert.deepEqual(closed.questions[1].counts,[4,1,4])
 assert.deepEqual(closed.questions[2].counts,[1,0,0,0,4])
 assert.deepEqual(closed.questions[3].comments,[{text:'__proto__',count:5}])
})
test('CSV quotes every cell and prevents spreadsheet formula execution',()=>{
 assert.equal(surveyCSV([['=cmd','  +42','-4','@id','"quote"','\nnew']]),'"\'=cmd","\'  +42","\'-4","\'@id","""quote""","\'\nnew"')
})
