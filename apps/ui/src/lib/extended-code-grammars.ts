import hljs from 'highlight.js/lib/core';
import c from 'highlight.js/lib/languages/c';
import csharp from 'highlight.js/lib/languages/csharp';
import clojure from 'highlight.js/lib/languages/clojure';
import dart from 'highlight.js/lib/languages/dart';
import fsharp from 'highlight.js/lib/languages/fsharp';
import go from 'highlight.js/lib/languages/go';
import http from 'highlight.js/lib/languages/http';
import java from 'highlight.js/lib/languages/java';
import julia from 'highlight.js/lib/languages/julia';
import kotlin from 'highlight.js/lib/languages/kotlin';
import objc from 'highlight.js/lib/languages/objectivec';
import ocaml from 'highlight.js/lib/languages/ocaml';
import powershell from 'highlight.js/lib/languages/powershell';
import r from 'highlight.js/lib/languages/r';
import rust from 'highlight.js/lib/languages/rust';
import swift from 'highlight.js/lib/languages/swift';
import angular from 'highlight.js/lib/languages/typescript';

const grammars = {
  c,
  csharp,
  clojure,
  dart,
  fsharp,
  go,
  http,
  java,
  julia,
  kotlin,
  objc,
  ocaml,
  powershell,
  r,
  rust,
  swift,
  angular,
};
for (const [name, grammar] of Object.entries(grammars)) hljs.registerLanguage(name, grammar);
