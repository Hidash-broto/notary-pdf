import User from '../model/user.mjs'
import fs from 'fs';
import FormData from 'form-data';
import axios from 'axios';
import DropboxSign from '@dropbox/sign';
import { PDFDocument } from 'pdf-lib';
import path from 'path'

export const createEmbedded = async (req, res) => {
    try {
        const signatureRequestApi = new DropboxSign.SignatureRequestApi();
        signatureRequestApi.username = process.env.HELLOSIGN_API_KEY;
        const filePath = req.file.path;

        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(401).json({ message: 'User not found' })
        }
        const opts = new DropboxSign.SignatureRequestCreateEmbeddedRequest();
        opts.clientId = process.env.HELLOSIGN_CLIENT_ID;
        opts.title = "Notary Signature Request";
        opts.subject = "Please sign this document";
        opts.message = "This document requires your signature and a notary stamp.";

        const signer1 = new DropboxSign.SubSignatureRequestSigner();
        signer1.emailAddress = user.email;
        signer1.name = 'Hidash';
        signer1.role = 'Signer';
        opts.signers = [signer1];

        const notaryStampField = new DropboxSign.SubFormFieldsPerDocumentBase();
        notaryStampField.type = DropboxSign.SubFormFieldsPerDocumentBase?.TypeEnum?.Text;
        notaryStampField.name = 'Notary Stamp';
        notaryStampField.signer = 0;
        notaryStampField.x = 200;
        notaryStampField.y = 300;
        notaryStampField.width = 150;
        notaryStampField.height = 20;
        notaryStampField.page = 1;
        notaryStampField.apiId = 'notary_stamp_field';
        notaryStampField.value = 'Notary Stamp: John Doe, Comm. 123456';
        notaryStampField.isReadonly = true;

        const signatureField = new DropboxSign.SubFormFieldsPerDocumentBase();
        signatureField.type = DropboxSign.SubFormFieldsPerDocumentBase.TypeEnum?.Signature;
        signatureField.name = 'Signature';
        signatureField.signer = 0;
        signatureField.x = 200;
        signatureField.y = 400;
        signatureField.width = 100;
        signatureField.height = 30;
        signatureField.page = 1;
        signatureField.apiId = 'signer_signature';

        const formFields = [signatureField, notaryStampField];
        opts.formFieldsPerDocument = [formFields];

        opts.files = [fs.createReadStream(filePath)];
        opts.test_mode = 1;


        const result = await signatureRequestApi.signatureRequestCreateEmbedded(opts);
        const signatureRequestId = result.body.signatureRequest.signatureRequestId;

        console.log(signatureRequestId)

        fs.unlink(uploadedFilePath, (err) => {
            if (err) console.error("Failed to delete temporary file:", err);
        });

        // const form = new FormData();
        // form.append('client_id', process.env.HELLOSIGN_CLIENT_ID);
        // form.append('title', 'Document to sign');
        // form.append('subject', 'Please sign this document');
        // form.append('message', 'Sign and return');
        // form.append('signers[0][email_address]', user?.email);
        // form.append('signers[0][name]', 'Hidash');
        // form.append('file[]', fs.createReadStream(filePath));
        // console.log(fs.createReadStream(filePath))

        // const auth = { username: process.env.HELLOSIGN_API_KEY, password: '' };

        // const headers = form.getHeaders();

        // const createResp = await axios.post('https://api.hellosign.com/v3/signature_request/create_embedded', form, {
        //     auth,
        //     headers,
        // });

        // const sigReq = createResp.data.signature_request;
        // const signatureId = sigReq.signatures[0].signature_id;
        // const signUrlResp = await axios.get(`https://api.hellosign.com/v3/embedded/sign_url/${signatureRequestId}`)
        // res.json({ status: true, signatureRequestId: sigReq.signature_request_id, signUrl: signUrlResp.data.embedded.sign_url })
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: 'Server error' })
    }
}

export const signTheDocument = async (req, res) => {
    try {
        console.log(req.file.path)
        const filePath = req.file.path;
        const pdfBytes = fs.readFileSync(filePath);
        const signatureBytes = fs.readFileSync('https://marketplace.canva.com/EAFAOnlel4w/5/0/1600w/canva-olive-%26-brown-minimalist-tender-aesthetic-with-stamp-signature-logo-0cx_n9xgPAU.jpg');
        const pdfDoc = await PDFDocument.load(pdfBytes);
        const signatureImage = await pdfDoc.embedPng(signatureBytes);
        const pages = pdfDoc.getPages();
        const firstPage = pages[0];

        firstPage.drawImage(signatureImage, {
            x: 400,
            y: 100,
            width: 150,
            height: 75,
        });

        const modifiedPdfBytes = await pdfDoc.save();

        const uploadsDir = path.join(process.cwd(), 'uploads');
        const filename = `signed-${Date.now()}-${Math.random().toString(36).substring(7)}.pdf`;
        const filepath = path.join(uploadsDir, filename);

        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }

        fs.writeFileSync(filepath, modifiedPdfBytes);

        console.log(`PDF saved to: ${filepath}`);
    } catch (error) {

    }
}