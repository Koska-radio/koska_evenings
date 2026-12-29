import React from 'react';
import bgPic from './images/schedule_background.png';
import './ArtistImage.css';
import { parseLink } from './lib/evenings';
import { useNowPlaying } from './NowPlayingProvider';

const STATION_PAGE = 'https://evenings.fm/koska-radio';

const ArtistImage = () => {
    const { online, image, url, loading } = useNowPlaying();

    if (loading) return <div className="loading">Loading stream cover...</div>;

    // The stream's link is often this site itself, which is no use here.
    const link = online ? parseLink(url) : null;
    const hasLink = link && !/(^|\.)koskaradio\.net$/.test(link.hostname);
    const isEvenings = !hasLink || /(^|\.)evenings\.fm$/.test(link.hostname);
    const showCover = online && image;

    return (
        <div className="artist-image-container">
            <a 
                href={hasLink ? link.href : STATION_PAGE} 
                target="_blank" 
                rel="noopener noreferrer"
                className="artist-image-content"
            >
                <img 
                    src={showCover ? image : bgPic} 
                    alt={online ? "Now Playing" : "Koska Radio Offline"} 
                    className={showCover ? "online-image" : "offline-image"}
                    loading="lazy"
                />
                <div className="play-overlay">
                    <div className="play-icon">{isEvenings ? '▶' : '→'}</div>
                    <span className="play-text">{isEvenings ? 'Listen on Evenings' : 'Open link'}</span>
                </div>
            </a>
        </div>
    );
};

export default ArtistImage;
