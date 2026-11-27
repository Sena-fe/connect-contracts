import type { AuthoringDraft } from '@/data/contracts';
import { NegotiationDetailWorkspace } from './NegotiationDetailWorkspace';
export function DraftNegotiationWorkspace({draft,onAuthor}:{draft:AuthoringDraft;onAuthor:()=>void}) {return <NegotiationDetailWorkspace source={draft} onAuthor={onAuthor}/>;}
