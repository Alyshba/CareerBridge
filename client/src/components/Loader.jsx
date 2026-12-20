import logo from "../assets/logo.png";

export default function Loader({ full = false, text = "Loading..." }) {
  return (
    <div className={`loader ${full ? "loader-full" : "loader-small"}`} role="status" aria-label={text}>
      <div className="loader-stage">
        <div className="loader-ring" />
        <div className="loader-orbit">
          <span className="loader-ball" />
        </div>
        <img className="loader-logo" src={logo} alt="" />
      </div>
      {full && <p className="loader-text">{text}</p>}
    </div>
  );
}