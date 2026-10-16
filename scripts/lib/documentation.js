// created by Lakshit Desai
function replaceDocumentationSection(source, name, content) {
  const start = `<!-- ${name}:start -->`;
  const end = `<!-- ${name}:end -->`;
  const first = source.indexOf(start);
  const last = source.indexOf(end);
  if (
    first < 0 ||
    last < first + start.length ||
    source.indexOf(start, first + start.length) !== -1 ||
    source.indexOf(end, last + end.length) !== -1
  )
    throw new Error(`README.md must contain one valid ${name} section.`);
  return (
    source.slice(0, first + start.length) +
    '\n\n' +
    content.trim() +
    '\n\n' +
    source.slice(last)
  );
}

module.exports = { replaceDocumentationSection };
