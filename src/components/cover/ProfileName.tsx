import { getContent } from '@/lib/content';
import Link from 'next/link';
import { FC } from 'react';
import Button from '../ui/Button';
import { Linkedin } from 'lucide-react';

interface ProfileNameProps {}

const ProfileName: FC<ProfileNameProps> = async () => {
    const { profile } = await getContent();
    return (
        <div className="text-3xl flex flex-col font-bold text-highlight">
            {profile.name}
            <div className="text-sm font-thin flex justify-between items-center">
                {profile.email}
                <Link
                    className="block md:hidden"
                    href={profile.linkedin}
                    target='_blank'
                    aria-label="Connect on LinkedIn"
                >
                    <Button variant="primary" sizes={'iconOnly'}>
                        <Linkedin />
                    </Button>
                </Link>
            </div>
        </div>
    );
};

export default ProfileName;
