import type { Contract } from '@/data/contracts';
import { NegotiationDetailWorkspace } from './NegotiationDetailWorkspace';
export function RedlineWorkspace({contract}:{contract:Contract}) {return <NegotiationDetailWorkspace source={contract}/>;}
