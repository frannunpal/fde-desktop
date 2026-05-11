/**
 * Type declaration for jsts UMD bundle (jsts/dist/jstmt.min.js).
 *
 * Maps the legacy UMD import path to the modern jsts v2.12.1 built-in types.
 * This allows removing @ts-expect-error and `as any` casts in PolygonUtil.
 */
declare module 'jsts/dist/jstmt.min.js' {
  import * as _jsts from 'jsts/types/jsts.js';
  export default _jsts;
}
