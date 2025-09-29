export const bus = new EventTarget();
export const fire = <T = any>(type: string, detail?: T) =>
  bus.dispatchEvent(new CustomEvent<T>(type, { detail }));