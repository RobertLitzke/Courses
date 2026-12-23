declare module 'virtual:tokens.css';
declare module 'virtual:redraw' {
  export interface Block { type: string; id?: string; caption?: string; task?: string; goal?: string; options?: Record<string, unknown> }
  export interface Item { key: string; course: string; lesson: string; id: string; was_id?: string; nth?: number; title: string; purpose?: string; was?: string; now?: string; marquee?: boolean; states?: string[] }
  export const list: { title: string; intro?: string; items: Item[]; courses: Record<string, string> };
  /** Each course as it was and as it is. */
  export const sides: Record<string, { FIGURES: Record<string, unknown>; lessons: Record<string, { title: string; parts: { blocks: Block[] }[] }> }[]>;
}
