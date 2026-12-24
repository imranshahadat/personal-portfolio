import { FC } from 'react';
import ProfilePic from './cover/ProfilePic';
import ProfileName from './cover/ProfileName';
import Button from './ui/Button';
import { Linkedin, FileDown } from 'lucide-react';
import Link from 'next/link';
import { getContent } from '@/lib/content';

interface CoverProps {}

const Cover: FC<CoverProps> = async () => {
    const { profile } = await getContent();
    return (
        <div
            className="flex rounded-lg w-full bg-no-repeat bg-cover"
            style={{ backgroundImage: `url('${profile.coverImage}')` }}
        >
            <div className="flex justify-center md:rounded-lg overflow-hidden md:px-10 py-5 backdrop-filter backdrop-blur-md w-full gap-2 md:gap-10">
                <ProfilePic />
                <div className="flex md:flex-1 flex-col justify-center gap-4">
                    <div className="flex justify-between items-center gap-5 ">
                        <ProfileName />
                        <div className="hidden md:flex items-center gap-2">
                            <Link target="_blank" href={profile.linkedin}>
                                <Button variant="primary" sizes={'small'}>
                                    <Linkedin />
                                    <span className="hidden md:block">
                                        Connect on LinkedIn
                                    </span>
                                </Button>
                            </Link>
                            <Link target="_blank" href={profile.cvFile}>
                                <Button variant="primary" sizes={'small'}>
                                    <FileDown />
                                    <span className="hidden md:block">
                                        {profile.cvLabel}
                                    </span>
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Cover;
