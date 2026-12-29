export default function ErrorBanner({ error }) {
	  if (!error) return null;

	return (
		<div className="error-banner">
			<p>{error.message}</p>
		</div>
	);
}
