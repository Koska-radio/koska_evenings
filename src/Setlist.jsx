import React from 'react';
import './Setlist.css';
import { useNowPlaying } from './NowPlayingProvider';

const Setlist = () => {
    // Empty while off air: the video then plays without text.
    const { description } = useNowPlaying();

    return (
        <div className="setlist-container">
            <video 
                autoPlay 
                loop 
                muted 
                playsInline
                className="setlist-background-gif"
            >
                <source src="/videos/waterfall.mp4" type="video/mp4" />
                Your browser does not support the video tag.
            </video>
            {description && (
                <div className="setlist-text-overlay">
                    <div className="setlist-scrolling-text">
                        {description}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Setlist;
