import test from 'node:test';
import assert from 'node:assert/strict';
import {localDay, isValidDay, normalizeEvents, reminderDate, makePersonal} from './domain.ts';

test('calendar dates are real and valid',()=>{
 assert.equal(isValidDay('2028-02-29'),true);
 assert.equal(isValidDay('2027-02-29'),false);
 assert.equal(isValidDay('2027-13-01'),false);
 assert.equal(isValidDay('2027-1-01'),false);
});
test('calendar filters malformed and past listings',()=>{
 const future=new Date(Date.now()+3*86400000);
 const upcoming={id:'1',name:'Volunteer day',date:localDay(future),venue:'Park',description:'Clean up'};
 const next={...upcoming,id:'2',date:localDay(new Date(Date.now()+5*86400000))};
 assert.deepEqual(normalizeEvents({events:[next,{...upcoming,id:'3',date:'2000-02-02'},null,{...upcoming,date:'invalid'},upcoming]}),[upcoming,next]);
 assert.throws(()=>normalizeEvents({wrong:[]}));
});
test('reminder is scheduled in local time on the selected day only when future',()=>{
 const now=new Date(2027,0,20,8,0);
 assert.deepEqual(reminderDate('2027-01-21',true,now),new Date(2027,0,20,9));
 assert.deepEqual(reminderDate('2027-01-21',false,now),new Date(2027,0,21,9));
 assert.equal(reminderDate('2027-01-20',true,now),null);
 assert.equal(reminderDate('2027-02-30',false,now),null);
});
test('personal plan is private and rejects invalid input',()=>{
 const day=localDay(new Date(Date.now()+3*86400000));
 assert.equal(makePersonal(' Cleanup ',day,' Public park ','Notes').name,'Cleanup');
 assert.equal(makePersonal('Cleanup',day,'Park','').personal,true);
 assert.throws(()=>makePersonal('Cleanup','2000-01-01','Park',''));
 assert.throws(()=>makePersonal('',day,'Park',''));
});
