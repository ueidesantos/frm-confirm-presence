const types = new Map([['image/jpeg','jpg'], ['image/png','png'], ['application/pdf','pdf']]);

export function supportsReceipt(mime) {
  return types.has(mime);
}

export function sendReceipt(res, file, filename) {
  if (!file?.receipt || !supportsReceipt(file.mime)) {
    res.writeHead(404).end();
    return;
  }
  const disposition = file.mime === 'application/pdf' ? 'attachment' : 'inline';
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox; frame-ancestors 'none'");
  res.setHeader('Content-Type',file.mime);
  res.setHeader('Content-Disposition',disposition+'; filename="'+filename+'.'+types.get(file.mime)+'"');
  res.end(file.receipt);
}
