function BrandLogo({ className = '', imageClassName = '' }) {
    return (
        <div className={`brand-lockup ${className}`.trim()}>
            <img
                className={`brand-logo-image ${imageClassName}`.trim()}
                src="/alms-logo.png"
                alt=""
                aria-hidden="true"
            />
            <span>ALMS</span>
        </div>
    )
}

export default BrandLogo
