export type CopilotAnswer={answer:string;followUps:string[];evidence:Array<{label:string;value:string;href?:string}>};
export interface InventoryCopilotProvider { answer(question:string):Promise<CopilotAnswer> }
