#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

function printUsageAndExit(message, code = 1) {
  if (message) {
    console.error(message);
  }
  console.error('Usage: node index.js <path-to-markdown-file>');
  process.exit(code);
}

function readMarkdownFile(filePath) {
  const resolvedPath = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolvedPath)) {
    printUsageAndExit(`Error: file not found: ${resolvedPath}`);
  }

  try {
    return fs.readFileSync(resolvedPath, 'utf8');
  } catch (err) {
    printUsageAndExit(`Error reading file: ${err.message}`);
  }
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function applyInlineFormatting(text) {
  // First escape HTML
  let result = escapeHtml(text);

  // Bold: **text**
  result = result.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  // Italic: *text* (but not **bold**)
  result = result.replace(/(^|[\s(])\*(?!\s)([^*]+?)\*(?!\*)/g, '$1<em>$2</em>');

  return result;
}

function markdownToHtml(markdown) {
  const lines = markdown.split(/\r?\n/);
  const htmlLines = [];
  let paragraphBuffer = [];

  function flushParagraph() {
    if (paragraphBuffer.length === 0) return;
    const text = paragraphBuffer.join(' ').trim();
    if (text.length === 0) {
      paragraphBuffer = [];
      return;
    }
    htmlLines.push(`<p>${applyInlineFormatting(text)}</p>`);
    paragraphBuffer = [];
  }

  for (const rawLine of lines) {
    const line = rawLine.trimRight();

    if (line.trim() === '') {
      flushParagraph();
      continue;
    }

    const headingMatch = /^(#{1,6})\s+(.*)$/.exec(line.trim());
    if (headingMatch) {
      flushParagraph();
      const level = headingMatch[1].length;
      const content = headingMatch[2].trim();
      htmlLines.push(
        `<h${level}>${applyInlineFormatting(content)}</h${level}>`
      );
      continue;
    }

    paragraphBuffer.push(line.trim());
  }

  flushParagraph();

  const body = htmlLines.join('\n');

  return [
    '<!DOCTYPE html>',
    '<html>',
    '<head>',
    '  <meta charset="utf-8" />',
    '  <title>Converted Markdown</title>',
    '</head>',
    '<body>',
    body,
    '</body>',
    '</html>'
  ].join('\n');
}

function main() {
  const args = process.argv.slice(2);
  if (args.length !== 1) {
    printUsageAndExit('Error: Markdown file path is required.');
  }

  const markdownPath = args[0];
  const markdown = readMarkdownFile(markdownPath);
  const html = markdownToHtml(markdown);
  process.stdout.write(html);
}

if (require.main === module) {
  main();
}

