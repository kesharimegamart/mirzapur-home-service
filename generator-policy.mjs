// Generator usage is settled separately; it is not an automatic package add-on.
export const GENERATOR_RATE=1000;
export const generatorRateLabel=rate=>'₹'+Number(rate).toLocaleString('en-IN')+'/hour';
export const GENERATOR_NOTICE='Generator Charges: '+generatorRateLabel(GENERATOR_RATE);
export const GENERATOR_USAGE='Actual usage billed separately.';
export const isGeneratorService=name=>/(?:\bgenerator\b|\bgenset\b|\bd\s*g\s*set\b|जनरेटर|जेनरेटर|जनरटर|जनरेटर)/i.test(String(name||'').normalize('NFKC'));
export const generatorNoteHTML=()=>'<div class="generator-quote-note"><strong>'+GENERATOR_NOTICE+'</strong><small>'+GENERATOR_USAGE+'</small></div>';
