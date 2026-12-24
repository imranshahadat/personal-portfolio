'use client';
import { FC, FormEvent, MouseEvent, useState } from 'react';
import Label from './ContactForm/Label';
import Button from './ui/Button';
import { useContact } from './Provider';
import { X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Spinner from './Spinner';
import { PortfolioContent } from '@/lib/content';

interface ContactFormProps {
    form: PortfolioContent['contactForm'];
}

const ContactForm: FC<ContactFormProps> = ({ form }) => {

    const { showForm, setFormVisibility } = useContact();
    const [loader, setLoader] = useState(false);
    const handleFormClick = (e: MouseEvent<HTMLFormElement>) => {
        // Prevent the click event from bubbling up to the outer div
        e.stopPropagation();
    };

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        message: '',
    });

    const readInput = ({ name, value }: { name: string; value: string }) => {
        setFormData({ ...formData, [name]: value });
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        setLoader(true);
        e.preventDefault();
        const { name, email, message } = formData;
        if (name && email && message) {
            try {
                // FormSubmit relays the message to the configured recipient
                // without needing a backend (activate the email once on first use).
                const response = await fetch(
                    `https://formsubmit.co/ajax/${form.recipient}`,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Accept: 'application/json',
                        },
                        body: JSON.stringify({
                            name,
                            email,
                            message,
                            _subject: form.subject,
                        }),
                    }
                );
                const data = await response.json();
                setLoader(false);

                if (response.ok && data.success === 'true') {
                    toast.success('Thanks for your email!');
                    setFormVisibility();
                } else {
                    throw new Error(data.message || 'Submission failed.');
                }
            } catch (error) {
                console.error('Error:', error);
                toast.error(
                    `Could not send the message. Email me at ${form.recipient}`
                );
            }
        } else {
            toast.error('Please fill in all fields.');
            setLoader(false);
        }
    };
    
    return (
        <>
            {showForm && (
                <div
                    className="h-screen bg-blur backdrop-filter backdrop-blur-sm bg-[rgba(0,0,0,0.9)] w-screen fixed z-40 flex items-center justify-center"
                    onClick={() => setFormVisibility()}
                >
                    <X
                        className="text-primary absolute right-5 top-5 cursor-pointer"
                        aria-label="Close contact form"
                    />
                    <form
                        method="POST"
                        onSubmit={handleSubmit}
                        onClick={handleFormClick}
                        className="grid gap-5 w-96 p-5 bg-cardPrimary rounded-lg text-info shadow-lg relative"
                    >
                        <Label
                            readInput={readInput}
                            value={formData.name}
                            name="name"
                            label="Full Name"
                        />
                        <Label
                            readInput={readInput}
                            value={formData.email}
                            name="email"
                            label="Email"
                            type="email"
                        />
                        <Label
                            readInput={readInput}
                            value={formData.message}
                            name="message"
                            label="Message"
                            type="textarea"
                        />
                        <Button
                            disabled={loader}
                            variant="highlight"
                            sizes="medium"
                            className="w-full"
                        >
                            {loader ? <Spinner /> : 'Submit'}
                        </Button>
                    </form>
                </div>
            )}
        </>
    );
};

export default ContactForm;
