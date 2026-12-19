import assert from 'node:assert/strict';
import {review,reviewPrompt} from '../src/core/review.js';

const log=[
    {date:'1936-01-01',group:'外交',title:'開局'},
    {date:'1939-01-02',group:'投降',title:'甲國投降'},
    {date:'1941-12-31',group:'外交',title:'停戰協議'},
    ...Array.from({length:90},(_,i)=>({date:'1944-03-01',group:'戰報',title:'戰線'+i}))
];
const data=m=>review(m,log,'1944-12-31','乙國');
assert.equal(data('recent').timeline.length,13);
assert.ok(data('recent').timeline[0].startsWith('1941-12-31'));
assert.equal(data('whole').timeline.length,9);
assert.ok(data('whole').timeline[0].includes('開局'));
assert.match(reviewPrompt(data('turns'),'戰史',[]),/【轉折】甲國投降/);
assert.ok(data('turns').timeline.length<=24);
assert.equal(review('whole',[],'1936-01-01','甲國').timeline.length,0);
assert.match(review('recent',[],'1940-02-29','甲國').period,/1937-02-28/);
console.log('三種戰史範圍、跨年、空紀錄與閏日測試通過');
