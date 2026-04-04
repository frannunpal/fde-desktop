declare module '*.module.css' {
  const classes: { [key: string]: string };
  export default classes;
}

declare module '*.css' {
  const content: string;
  export default content;
}

// Global constants injected by Vite during build
declare const __APP_VERSION__: string;
declare const __PROD__: boolean;
