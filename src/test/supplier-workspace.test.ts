import { describe,it,expect } from 'vitest';
import { SUPPLIER_PROFILES, newSupplierRelationship,saveSupplierRelationship,addSupplierAction,completeSupplierAction,supplierWorkspace,saveSupplierAssessment,DEMO_REQUESTS,DEMO_APPROVAL_RECORDS,DEMO_SIGNATURE_PACKETS,DEMO_NEGOTIATIONS,DEMO_OBLIGATIONS,DEMO_RENEWALS,MATERIAL_PRICES } from '@/data/contracts';
const input={requests:DEMO_REQUESTS,drafts:[],approvals:DEMO_APPROVAL_RECORDS,signaturePackets:DEMO_SIGNATURE_PACKETS,negotiations:DEMO_NEGOTIATIONS,repositoryRecords:[],obligations:DEMO_OBLIGATIONS,renewals:DEMO_RENEWALS,prices:MATERIAL_PRICES};
const supplier=SUPPLIER_PROFILES[0];if(!supplier)throw new Error('Missing supplier');
describe('Supplier relationship and session workspace',()=>{
 it('validates relationship updates and preserves immutable history and identity',()=>{
 const seed=newSupplierRelationship(supplier);expect(saveSupplierRelationship(seed,{...seed,email:'bad'},'review')).toBeNull();expect(saveSupplierRelationship(seed,seed,'')).toBeNull();
 const next=saveSupplierRelationship(seed,{...seed,owner:'Demo buyer',status:'On hold'},'Review commercial risk');expect(next?.id).toBe(seed.id);expect(next?.history.length).toBe(2);expect(seed.owner).toBe(supplier.owner);expect(seed.history.length).toBe(1);
 });
 it('requires action owner and completion outcome without modifying contracts',()=>{
 const seed=newSupplierRelationship(supplier);expect(addSupplierAction(seed,{title:'Follow up',owner:'',due:'2026-11-01'})).toBeNull();const next=addSupplierAction(seed,{title:'Follow up',owner:'Buyer',due:'2026-11-01'});if(!next)throw new Error('Missing action');const action=next.actions[0];if(!action)throw new Error('Missing action');expect(completeSupplierAction(next,action.id,'')).toBeNull();expect(completeSupplierAction(next,action.id,'Confirmed')?.actions[0]?.status).toBe('Done');expect(next.actions[0]?.status).toBe('Open');
 });
 it('includes session-executed seed contracts exactly once',()=>{
 const packet=input.signaturePackets.find(p=>p.status==='Awaiting signatures');if(!packet)throw new Error('Missing signature packet');const before=supplierWorkspace(packet.supplier,input);const after=supplierWorkspace(packet.supplier,{...input,signaturePackets:input.signaturePackets.map(p=>p.id===packet.id?{...p,status:'Executed',executionDate:'2026-10-19'}:p)});
 expect(after.active.some(r=>r.id===packet.contractId)).toBe(true);expect(after.pipeline.some(r=>r.id===packet.contractId)).toBe(false);expect(after.contracts.filter(r=>r.id===packet.contractId)).toHaveLength(1);expect(after.active.length).toBe(before.active.length+1);
 });
 it('scopes requests prices findings and obligations to the supplier',()=>{
 const p=supplierWorkspace(supplier.name,input);expect(p.contracts.every(r=>r.supplier===supplier.name)).toBe(true);expect(p.requests.every(r=>r.supplier===supplier.name)).toBe(true);expect(p.prices.every(r=>p.contracts.some(c=>c.id===r.agreementId))).toBe(true);expect(p.findings.every(r=>r.supplier===supplier.name)).toBe(true);
 });
 it('saves immutable assessment measurements',()=>{
 const p=supplierWorkspace(supplier.name,input);const seed=newSupplierRelationship(supplier);const next=saveSupplierAssessment(seed,p,'Assessment summary');p.activeValue=123;expect(next?.assessments[0]?.activeValue).not.toBe(123);expect(seed.assessments).toEqual([]);
 });
});
