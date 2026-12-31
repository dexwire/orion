// Lets node find three.js where the page finds it.
export const resolve = (name, context, next) => (name === 'three' ? { url: new URL('../vendor/three/three.module.js', import.meta.url).href, shortCircuit: true } : next(name, context));
