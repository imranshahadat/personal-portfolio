import Image from 'next/image';
import { getContent } from '@/lib/content';
import { FC } from 'react';

interface ProfilePicProps {}

const ProfilePic: FC<ProfilePicProps> = async () => {
    const { profile } = await getContent();
    return (
        <div className="">
            <Image
                alt={profile.name}
                src={profile.avatar}
                height={120}
                width={120}
                className="w-24 h-24 object-cover border-4 border-white rounded-full shadow-md"
            />
        </div>
    );
};

export default ProfilePic;
