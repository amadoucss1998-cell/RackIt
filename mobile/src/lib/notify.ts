// Tiny toast bus so non-UI modules (store, cloud) can show messages without importing UI code.
let handler: (msg: string) => void = () => {};
export const setToastHandler = (h: (msg: string) => void) => { handler = h; };
export const toast = (msg: string) => handler(msg);
