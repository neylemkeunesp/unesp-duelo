/**
 * @typedef {{key:string,label:string,unit:string,direction:'high'|'low',inverted?:boolean,icon:string}} AttributeDef
 * @typedef {Record<string, number>} CardValues
 * @typedef {{id:string,group:number,letter:string,isTrunfo:boolean,name:string,year:number,version:string,emoji:string,city?:string,sigla?:string,image?:string,photoCredit?:string,photoUrl?:string,source?:string,values:CardValues}} Card
 * @typedef {{id:string,name:string,pile:Card[],nitroAvailable:boolean,isAI:boolean}} Player
 * @typedef {'setup'|'privacy'|'choose'|'reveal'|'gameover'} Phase
 * @typedef {{
 *   phase: Phase,
 *   players: Player[],
 *   currentPlayerIndex: number,
 *   round: number,
 *   pile: Card[],
 *   lastResult: null | {
 *     attributeKey:string,
 *     inverted:boolean,
 *     entries: {playerId:string, playerName:string, card:Card, value:number, winner:boolean, eliminated:boolean, reason:string, reused:boolean}[],
 *     winnerPlayerId: string | null,
 *     tie: boolean,
 *     tiePlayerIds: string[],
 *     trunfoPlayed: boolean,
 *     trunfoBlocked: boolean
 *   },
 *   winnerId: string | null,
 *   log: string[],
 *   nitroMode: boolean,
 *   _tiePlayerIds: string[] | null,
 *   _lastPlayed: Record<string, Card>
 * }} GameState
 */
export {};
