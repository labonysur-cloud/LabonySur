export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ success: false, message: 'Method Not Allowed' });
    }

    const accessKey = process.env.WEB3FORMS_ACCESS_KEY;
    if (!accessKey) {
        console.error('Missing WEB3FORMS_ACCESS_KEY environment variable.');
        return res.status(500).json({
            success: false,
            message: 'Contact form key is not configured on the server.'
        });
    }

    try {
        const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
        const name = (body.name || '').trim();
        const email = (body.email || '').trim();
        const subject = (body.subject || '').trim();
        const message = (body.message || '').trim();

        if (!name || !email || !message) {
            return res.status(400).json({
                success: false,
                message: 'Please fill in your name, email, and message.'
            });
        }

        const response = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json'
            },
            body: JSON.stringify({
                access_key: accessKey,
                name,
                email,
                replyto: email,
                from_name: name,
                subject: subject || `Portfolio message from ${name}`,
                message: `Sender Name: ${name}\nSender Email: ${email}\n\n${message}`
            })
        });

        const data = await response.json().catch(() => ({}));

        if (response.ok && data.success) {
            return res.status(200).json({
                success: true,
                message: 'Your message has been sent successfully!'
            });
        }

        return res.status(response.status || 400).json({
            success: false,
            message: data.message || 'Failed to send message.'
        });
    } catch (error) {
        console.error('Contact form error:', error);
        return res.status(500).json({
            success: false,
            message: 'Something went wrong. Please try again later.'
        });
    }
}
