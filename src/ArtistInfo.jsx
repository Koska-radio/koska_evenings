import React from 'react';
import './ArtistInfo.css';
import { useContent } from './ContentProvider';
import HomePlayer from './HomePlayer';
import SmsSignup from './SmsSignup';

function ArtistInfo() {
const { showcase, loading } = useContent();

return (
    <div className="artist-info-container">
        <div className="artist-info-content">
            <HomePlayer />
            <SmsSignup />
            {!loading && showcase && (
                <div className="artist-section">
                    <h2>{showcase.title}</h2>
                    {showcase.text.map((paragraph) => (
                        <p key={paragraph} className="artist-description">{paragraph}</p>
                    ))}
                    {showcase.links.length > 0 && (
                        <>
                            <p className="artist-description">
                                <strong>Find them at:</strong>
                            </p>
                            <div className="artist-links">
                                {showcase.links.map(({ label, url }) => (
                                    <a 
                                        key={label}
                                        href={url} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="social-link"
                                    >
                                        {label}
                                    </a>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    </div>
);
}

export default ArtistInfo;
