import List from '@/components/ui/List';
import { getIcon } from '@/lib/icons';
import { getContent } from '@/lib/content';
import { FC } from 'react';

interface IntroProps {}

const Intro: FC<IntroProps> = async () => {
    const { hero } = await getContent();
    return (
        <div id="introduction" className="flex flex-1 flex-col md:flex-row gap-7 scroll-mt-24">
            <div className="flex flex-1">
                <iframe
                    className="w-full aspect-video rounded-lg"
                    src={`https://www.youtube.com/embed/${hero.videoId}`}
                    title={hero.videoTitle}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    loading="lazy"
                    allowFullScreen
                ></iframe>
            </div>
            <div className="flex flex-col justify-between flex-1 p-5 md:p-0">
                <div className="flex flex-col gap-4 ">
                    <div className="text-2xl text-highlight font-semibold">
                        {hero.heading}
                    </div>
                    <div className="flex flex-wrap gap-4">
                        {hero.badges.map((badge) => {
                            const Icon = getIcon(badge.icon);
                            return (
                                <List key={badge.label} variant="info" sizes="xs">
                                    <Icon size={16} /> {badge.label}
                                </List>
                            );
                        })}
                    </div>
                </div>
                <div className="text-secondary text-sm mt-2 md:mt-0  max-w-[500px]">
                    {hero.intro}
                </div>
            </div>
        </div>
    );
};

export default Intro;
