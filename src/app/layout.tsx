import './globals.css';
import type { Metadata } from 'next';
import SideBar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import ContactForm from '@/components/ContactForm';
import { ContactFormProvider, MenuProvider } from '@/components/Provider';
import { Toaster } from 'react-hot-toast';
import { getContent } from '@/lib/content';

// Render per request so content edits (admin editor, MCP, manual) are live.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
    const content = await getContent();
    return {
        title: content.metadata.title,
        description: content.metadata.description,
    };
}

export default async function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const content = await getContent();
    return (
        <html lang="en">
            <body>
                <MenuProvider>
                    <ContactFormProvider>
                        <ContactForm form={content.contactForm} />
                        <Toaster />
                        <div className="flex">
                            <SideBar sidebar={content.sidebar} />
                            <main className="flex-1 pl-0 lg:pl-[300px]">
                                <Navbar navbar={content.navbar} />
                                {children}
                            </main>
                        </div>
                    </ContactFormProvider>
                </MenuProvider>
            </body>
        </html>
    );
}
