export const DROPDOWN_ROOT = 'relative inline-block'
export const DROPDOWN_TRIGGER = [
  'inline-flex h-[38px] cursor-pointer items-center gap-[0.4rem] rounded-full',
  'border border-chalk/35 bg-transparent px-[0.8rem]',
  'font-mono text-[0.8rem] font-semibold leading-none tracking-[0.08em]',
  'transition-colors duration-300 hover:border-chalk/70 hover:bg-chalk/10',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
].join(' ')
export const DROPDOWN_CHEVRON = 'size-[10px] transition-transform duration-300'
export const DROPDOWN_MENU = [
  'absolute right-0 top-[calc(100%+10px)] z-50 m-0 min-w-46 origin-top-right list-none',
  'rounded-[18px] border border-chalk/20 bg-night/95 p-[6px]',
  'shadow-[0_24px_60px_rgba(0,0,0,0.5)] backdrop-blur-[14px]',
].join(' ')
export const DROPDOWN_ITEM = [
  'flex w-full cursor-pointer items-center gap-[0.8rem] rounded-xl border-0 px-[0.8rem] py-[0.7rem]',
  'text-left text-[0.95rem] leading-none text-chalk transition-colors duration-200',
  'hover:bg-chalk/10 focus-visible:bg-chalk/10 focus-visible:outline-0',
].join(' ')
export const DROPDOWN_ITEM_ACTIVE =
  'bg-canary/15 after:ml-auto after:size-[7px] after:rounded-full after:bg-canary'
export const DROPDOWN_BADGE =
  'w-7 font-mono text-[0.72rem] font-semibold tracking-[0.1em] text-canary'
