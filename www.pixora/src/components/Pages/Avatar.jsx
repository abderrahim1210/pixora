import React, { useEffect, useState } from 'react'

const Avatar = ({ src, alt = "avatar", size = 50, rounded = true }) => {
    const [loaded, setLoaded] = useState(false);

    // Restart the fade-in whenever a new source is selected.
    useEffect(() => {
        // The source change must immediately discard the previous image's loaded state.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoaded(false);
    }, [src]);

    const handleError = (e) => {
        // Disable retries before switching to the fallback image.
        e.currentTarget.onerror = null;
        e.currentTarget.src = "/outils/pngs/useracc2.webp";
        setLoaded(true);
    };

    return (
        <div data-bs-page="avatar">
            {/* Keep the circular frame sized by the prop, not by the image. */}
            <div className='avatar-container' style={{ width: size, height: size }}>
                {!loaded && <div className='skeleton'></div>}
                <img
                    src={src ?? "/outils/pngs/useracc2.webp"}
                    alt={alt}
                    className={`avatar-img ${loaded ? "show" : "hide"} ${rounded ? "rounded" : ""}`}
                    onLoad={() => setLoaded(true)}
                    onError={handleError}
                />
            </div>
        </div>
    )
}

export default Avatar