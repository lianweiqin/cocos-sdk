declare const cocosConfig: {
    default: {
        projectName: string;
    };
    cmake: {
        windows: {
            generators: {
                G: string;
                V: string;
            }[];
        };
    };
};
export default cocosConfig;
