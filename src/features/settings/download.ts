/**
 * Hands a text file to the browser as a download, through a Blob link: no server, nothing leaves
 * the device. The link is let go of a minute later, not at once, because Safari (iPad) starts the
 * download after the click returns and needs the link alive until then.
 */
export function downloadText(fileName: string, text: string, type = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.hidden = true;
  // In the page, or some browsers ignore the click.
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
