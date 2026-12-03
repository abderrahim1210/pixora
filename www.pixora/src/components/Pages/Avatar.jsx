import React, { useEffect, useState } from 'react'

const Avatar = ({ src, alt = "avatar", size = 50, rounded = true }) => {
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        setLoaded(false);
    }, [src]);

    const handleError = (e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = "/outils/pngs/useracc2.webp";
        setLoaded(true);
    };

    return (
        <div data-bs-page="avatar">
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