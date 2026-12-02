import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Avatar from '../Avatar';

const PhotographersTemplate = ({ photographers }) => {
    const navigate = useNavigate();
    return (
        photographers?.map((u) => (
            <div className="card photographers" key={u.id}>
                <div className="card-body">
                    <div className="mt-3 mb-3">
                        <Avatar
                            src={u.photo_profile || "/outils/pngs/useracc2.webp"}
                            alt={u.username}
                            size={100}
                        />
                    </div>
                    <div className="mt-3 mb-3">
                        <span>
                            {u.username}
                        </span>
                    </div>
                    <div className="mt-3 mb-3">
                        <button
                            type="button"
                            className="followButton btn"
                            id="followButton"
                            onClick={() => navigate(`/photographer/${u.id}`)}
                        >
                            View profile
                        </button>
                    </div>
                </div>
            </div>
        ))
    )
}

export default PhotographersTemplate