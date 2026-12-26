import styles from "./RedirectStatusPanel.module.css";

type Props = {value:number;language:"et"|"en";zone?:string};

export function ReviewTime({value,language,zone}:Props) {
  const format = new Intl.DateTimeFormat(language === "et" ? "et-EE" : "en-GB", {
    day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",
    timeZone:zone,timeZoneName:"short",
  });
  return (
    <time dateTime={new Date(value).toISOString()}>
      {format.formatToParts(value).map((part,index) => part.type === "timeZoneName"
        ? <span className={styles.zone} key={index}>{part.value}</span>
        : part.value)}
    </time>
  );
}
