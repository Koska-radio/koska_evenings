import React from 'react';
import './Marquee.css'; // CSS file with same styles as above
import { useNowPlaying } from './NowPlayingProvider';
import { usePlayer } from './PlayerProvider';

const KoskaRadioMarquee = () => {
    const { online, name, host, loading, error } = useNowPlaying();
    const { status } = usePlayer();

    if (loading) return <div className="loading">Loading stream data...</div>;

    let text = 'Koska Radio is off air';
    if (status === 'reconnecting') text = 'Reconnecting…';
    else if (online) text = host ? `${name} w/ ${host}` : name;
    else if (error) text = 'Koska Radio';

    return (
        <div className="marquee-container">
            <div className="marquee-content">
                {text}  -  
                {text} -  
                {text} -  
            </div>
        </div>
    );
};

export default KoskaRadioMarquee;
