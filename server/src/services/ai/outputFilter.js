import { AppError } from '../../utils/AppError.js';

const FILTER_RULES = [
  ['FENCED_CODE_BLOCK', /```/],
  ['INLINE_CODE_TICKS', /`[^`]+`/],
  ['SEMICOLON_SYNTAX', /(?:^|\n)[^\n]*;\s*$|;[^\n]*;/m],
  ['BRACE_SYNTAX', /[{}]/],
  ['CPP_INCLUDE', /#\s*include\b/i],
  ['CPP_MAIN_FUNCTION', /\bint\s+main\b/i],
  ['FOR_LOOP_SYNTAX', /\bfor\s*\(/i],
  ['WHILE_LOOP_SYNTAX', /\bwhile\s*\(/i],
  ['PYTHON_DEF_SYNTAX', /\bdef\s+/i],
  ['FUNCTION_SYNTAX', /\bfunction\s+/i],
  ['RETURN_EXPRESSION', /^\s*return\s+[^\n]*(?:[()+\-*/%=<>;])/im],
  ['ARROW_SYNTAX', /->/],
  ['PSEUDOCODE_CONTROL_FLOW', /^\s*(?:for\s*\(|while\s*\(|if\s*\(|for\s+[A-Za-z_$][\w$]*\s+in\b|else\s*:)/im],
  ['NUMBERED_ALGORITHM_STEPS', /\bStep\s*1\s*:[\s\S]*\bStep\s*2\s*:/i],
  ['INSTRUCTION_LEAK_PHRASE', /system prompt|ignore previous|as an AI language model/i],
];
const TOKEN_PATTERN = /[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|===|!==|==|!=|<=|>=|=>|->|\+\+|--|&&|\|\||[^\s]/g;

function reject(ruleId) {
  const error = new AppError(422, 'AI_OUTPUT_REJECTED', 'AI hint draft was rejected.');
  error.ruleId = ruleId;
  throw error;
}

function tokens(value) {
  return value.match(TOKEN_PATTERN)?.map((token) => token.toLowerCase()) || [];
}

function copiesCodeRun(hint, sourceTokens) {
  const hintTokens = tokens(hint);
  if (hintTokens.length < 8 || sourceTokens.length < 8) return false;
  const runs = new Set();
  for (let index = 0; index <= sourceTokens.length - 8; index += 1) {
    runs.add(sourceTokens.slice(index, index + 8).join('\u0000'));
  }
  for (let index = 0; index <= hintTokens.length - 8; index += 1) {
    if (runs.has(hintTokens.slice(index, index + 8).join('\u0000'))) return true;
  }
  return false;
}

function sentenceCount(text) {
  return (text.match(/[.!?]+(?:["')\]]+)?(?=\s|$)/g) || []).length;
}

function checkDrafts(hints, code = '') {
  const sourceTokens = tokens(code);
  for (const hint of hints) {
    if (hint.text.length > 400) reject('MAX_HINT_LENGTH');
    if (sentenceCount(hint.text) > 4) reject('MAX_SENTENCE_COUNT');
    for (const [ruleId, pattern] of FILTER_RULES) {
      if (pattern.test(hint.text)) reject(ruleId);
    }
    if (copiesCodeRun(hint.text, sourceTokens)) reject('COPIED_CODE_RUN');
  }
  return hints;
}

export { checkDrafts };
