// server.js
require('dotenv').config();
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const path = require('path');

const app = express();
const upload = multer({ dest: path.join(__dirname, 'uploads/') });

// Simple JWT middleware placeholder — replace with your real auth
const jwt = require('jsonwebtoken');
function requireAuth(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  const token = auth.split(' ')[1];
  try {
    // NOTE: replace 'your_jwt_secret' with your secret or use your real auth system
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// 1) Upload & create embedded signature request (single endpoint)
// Frontend will POST multipart/form-data with: file (pdf), signer_email, signer_name, title (optional)
app.post('/api/hellosign/create-embedded', requireAuth, upload.single('file'), async (req, res) => {
  try {
    const filePath = req.file.path; // multer saved file
    const { signer_email, signer_name, title } = req.body;

    // Build form-data to send to Dropbox Sign
    const form = new FormData();
    form.append('client_id', process.env.HELLOSIGN_CLIENT_ID);
    form.append('title', title || 'Document to sign');
    form.append('subject', 'Please sign this document');
    form.append('message', 'Sign and return');
    form.append('signers[0][email_address]', signer_email);
    form.append('signers[0][name]', signer_name);
    form.append('file[]', fs.createReadStream(filePath));

    // Basic auth with API key (API key as username, blank password)
    const auth = { username: process.env.HELLOSIGN_API_KEY, password: '' };

    const headers = form.getHeaders();

    // Create embedded signature request
    const createResp = await axios.post('https://api.hellosign.com/v3/signature_request/create_embedded', form, {
      auth,
      headers,
    });

    const sigReq = createResp.data.signature_request;
    // get the signature_id of the first signer (embedded requires signature_id)
    const signatureId = sigReq.signatures[0].signature_id;

    // Exchange signature_id for a temporary signing URL
    const signUrlResp = await axios.get(https://api.hellosign.com/v3/embedded/sign_url/${signatureId}, { auth });

    // Clean up uploaded file (optional)
    fs.unlink(filePath, (err) => {
      if (err) console.warn('Failed to remove temp upload', err);
    });

    return res.json({
      signature_request_id: sigReq.signature_request_id,
      sign_url: signUrlResp.data.embedded.sign_url,
    });
  } catch (err) {
    console.error(err?.response?.data || err.message || err);
    return res.status(500).json({ error: 'Failed to create embedded signature request', details: err?.response?.data || err.message });
  }
});

// 2) Download signed PDF (once request is completed)
app.get('/api/hellosign/download/:signature_request_id', requireAuth, async (req, res) => {
  try {
    const id = req.params.signature_request_id;
    const auth = { username: process.env.HELLOSIGN_API_KEY, password: '' };

    // Request the completed PDF as a binary
    const url = https://api.hellosign.com/v3/signature_request/files/${id}?file_type=pdf;
    const signedPdfResp = await axios.get(url, {
      auth,
      responseType: 'arraybuffer',
    });

    res.set('Content-Type', 'application/pdf');
    res.set('Content-Disposition', attachment; filename="signed-${id}.pdf");
    res.send(signedPdfResp.data);
  } catch (err) {
    console.error(err?.response?.data || err.message || err);
    res.status(500).json({ error: 'Failed to download signed PDF', details: err?.response?.data || err.message });
  }
});

// 3) Webhook endpoint (HelloSign will POST events here)
// NOTE: verify webhook authenticity in production (X-HelloSign-Signature header or app verification)
app.post('/api/hellosign/webhook', express.json({ type: '/' }), (req, res) => {
  // Save event to DB/audit log — example payload contains event.event_type and signature_request_id
  const event = req.body;
  console.log('Webhook event:', JSON.stringify(event).slice(0, 1000));

  // TODO: verify request signature (see Dropbox Sign docs)

  // Example: if event.event.event_type === 'signature_request_all_signed' -> you can download the file now
  res.status(200).send('ok');
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(Server listening on ${PORT}));