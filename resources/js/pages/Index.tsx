interface Props {
    laravelVersion: string;
}

export default function Welcome({ laravelVersion }: Props) {
    return (
        <div className="mx-auto w-sm my-12">
            <h1 className="text-3xl">Hello World</h1>
            <p>
                Laravel Go Version: <strong>{laravelVersion}</strong>
            </p>
        </div>
    );
}
