interface IMessageInfo {
    type: string;
    path: string;
    method?: string;
    args?: any[];
}
declare const RawWarning: {
    (...data: any[]): void;
    (message?: any, ...optionalParams: any[]): void;
};
declare function executeScript(path: string, method?: string, args?: any[]): Promise<any>;
