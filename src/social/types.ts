/** Lo que se comparte en la comunidad. Cada publicación lleva sus propios datos: no depende de lo que haya en el teléfono de quien la mira. */
import type { GameId, Metric } from '../core/types';

export type Rel = 'me' | 'none' | 'asked' | 'following';
export interface Person { id: string; user: string; name: string; bio?: string; photo?: string | null; private: boolean; rel: Rel; /** te sigue o te pidió seguirte */ back?: 'sigue' | 'pide' | null; /** amigos en común */ mutual?: number; stats?: { posts: number; followers: number; following: number; month: number; days: number }; blocked?: boolean }
/** Una serie: [kg, repeticiones, segundos, minutos, km, tipo]. Sin peso si la persona prefirió no mostrarlo. */
export type PSet = [number | null, number | null, number | null, number | null, number | null, 'n' | 'w' | 'f' | 'd'];
export interface PItem { n: string; /** ejercicio de la biblioteca, si es uno de ella */ id?: string; m: Metric; mus?: string[]; ss?: number; s: PSet[] }
export interface WorkoutData { name: string; mins: number; vol?: number; sets: number; items: PItem[]; prs: [string, string][]; /** descansos a tiempo y totales */ rests?: [number, number]; hide?: boolean }
export interface GoalData { ex: string; id?: string; text: string; kg?: number; side?: number[] }
export type Post = { id: string; by: Person; at: number; text: string; photo?: string | null; cheers: number; cheered: boolean; comments: number; copies: number; mine: boolean } & ({ kind: 'entreno'; data: WorkoutData } | { kind: 'objetivo'; data: GoalData } | { kind: 'foto'; data: Record<string, never> });
export type NewPost = { text: string; photo?: Blob | null } & ({ kind: 'entreno'; data: WorkoutData } | { kind: 'objetivo'; data: GoalData } | { kind: 'foto'; data: Record<string, never> });
export interface Comment { id: string; by: Person; at: number; text: string; mine: boolean }
export type NoticeKind = 'pide' | 'sigue' | 'acepta' | 'animo' | 'comenta' | 'copia';
export interface Notice { id: string; at: number; kind: NoticeKind; by: Person; post?: string; text?: string; seen: boolean }
export interface WeekStats { week: string; days: number; plates: number; best: Partial<Record<GameId, number>> }
export interface BoardRow { by: Person; days: number; plates: number; best: Partial<Record<GameId, number>> }
export interface Me extends Person { rel: 'me'; invite: string }
export interface SignUp { user: string; name: string; pass: string; invite: string }

/** Un servidor de la comunidad. Hay dos: el de verdad (Supabase) y uno de mentira para probar. */
export interface Social {
  demo: boolean;
  me(): Promise<Me | null>; signUp(s: SignUp): Promise<{ me: Me; key: string }>; signIn(user: string, pass: string): Promise<Me>; recover(user: string, key: string, pass: string): Promise<{ me: Me; key: string }>; signOut(): Promise<void>; removeMe(): Promise<void>;
  saveMe(p: { name: string; bio: string; private: boolean; photo?: Blob | null }): Promise<Me>;
  feed(before?: number): Promise<Post[]>; postsOf(id: string, before?: number): Promise<Post[]>; post(id: string): Promise<Post | null>; publish(p: NewPost): Promise<Post>; removePost(id: string): Promise<void>; cheer(id: string, on: boolean): Promise<void>; copied(id: string): Promise<void>;
  comments(id: string): Promise<Comment[]>; comment(id: string, text: string): Promise<Comment>; removeComment(id: string): Promise<void>;
  person(user: string): Promise<Person | null>; search(q: string): Promise<Person[]>; suggestions(): Promise<Person[]>; people(id: string, which: 'followers' | 'following'): Promise<Person[]>;
  follow(id: string): Promise<Rel>; unfollow(id: string): Promise<void>; answer(id: string, yes: boolean): Promise<void>; dropFollower(id: string): Promise<void>;
  notices(): Promise<Notice[]>; unread(): Promise<number>; block(id: string, on: boolean): Promise<void>; blocked(): Promise<Person[]>; report(what: { post?: string; person?: string; comment?: string }, why: string): Promise<void>;
  board(week: string): Promise<BoardRow[]>; pushWeek(w: WeekStats): Promise<void>;
  /** Dirección para mostrar una foto guardada en el servidor. */
  photo(path: string): Promise<string | null>;
}
/** Error con un mensaje para mostrar tal cual. */
export class SocialError extends Error { constructor(m: string, public code = '') { super(m); } }
