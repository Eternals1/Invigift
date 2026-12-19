declare module 'heic-convert' {
  interface HeicConvertOptions {
    buffer: Buffer | Uint8Array | ArrayBuffer;
    format: 'JPEG' | 'PNG';
    quality?: number;
  }

  function convert(options: HeicConvertOptions): Promise<Buffer>;
  namespace convert {
    function all(
      options: HeicConvertOptions
    ): Promise<Array<{ convert: () => Promise<Buffer> }>>;
  }

  export = convert;
}
